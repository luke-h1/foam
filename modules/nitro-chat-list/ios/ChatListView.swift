import UIKit

/// Posted on the main thread once the marker row is laid out. The bench
/// probe pod observes it; this pod cannot import that pod because its
/// C++ interop mode conflicts with ExpoModulesCore's headers.
public let chatListMountedNotification = Notification.Name("foam.bench.chat-list-mounted")

/// One row and its drawn layout, built on first use and kept until the row
/// leaves the window, an image loads or the width changes.
private final class ChatListEntry {
  let id: String
  let row: NitroChatRow
  var layout: ChatRowLayout?
  var frames: ChatRowGeometry.Frames?

  init(row: NitroChatRow) {
    id = row.id
    self.row = row
  }
}

/// A UICollectionView of chat rows. Each update is a delta: rows to drop at
/// the front and rows to append at the end, applied in one batch update. A
/// reset replaces the window. The newest row stays at the bottom, and the
/// view stamps the bench probe once the marker row is laid out.
final class ChatListView: UIView, UICollectionViewDataSource, UICollectionViewDelegateFlowLayout {
  private let layout = UICollectionViewFlowLayout()
  private let collectionView: UICollectionView
  private var entries: [ChatListEntry] = []
  private var lastSeq: Double = 0
  private var awaitingReset = false
  private var measuredWidth: CGFloat = 0
  var onResync: ((Double) -> Void)?

  override init(frame: CGRect) {
    collectionView = UICollectionView(frame: .zero, collectionViewLayout: layout)
    super.init(frame: frame)
    layout.minimumLineSpacing = 0
    layout.minimumInteritemSpacing = 0
    collectionView.backgroundColor = .black
    collectionView.contentInsetAdjustmentBehavior = .never
    collectionView.contentInset = UIEdgeInsets(top: 0, left: 0, bottom: 8, right: 0)
    collectionView.register(ChatRowCell.self, forCellWithReuseIdentifier: ChatRowCell.reuseIdentifier)
    collectionView.dataSource = self
    collectionView.delegate = self
    backgroundColor = .black
    addSubview(collectionView)
    ChatRowImageCache.shared.onLoaded = { [weak self] in
      self?.reloadForLoadedImages()
    }
  }

  @available(*, unavailable)
  required init?(coder _: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    collectionView.frame = bounds
    if bounds.width != measuredWidth {
      measuredWidth = bounds.width
      entries.forEach { $0.frames = nil }
      layout.invalidateLayout()
    }
  }

  func apply(_ update: NitroChatListUpdate, marker: String?) {
    if update.reset {
      applyReset(update)
    } else if update.seq == lastSeq + 1, !awaitingReset {
      applyDelta(update)
    } else {
      requestResync(seq: update.seq)
      return
    }
    lastSeq = update.seq

    collectionView.layoutIfNeeded()
    scrollToEnd()
    collectionView.layoutIfNeeded()

    if let marker, entries.last?.id == marker {
      NotificationCenter.default.post(name: chatListMountedNotification, object: marker)
    }
  }

  private func applyReset(_ update: NitroChatListUpdate) {
    awaitingReset = false
    entries = update.rows.map(ChatListEntry.init)
    collectionView.reloadData()
  }

  private func applyDelta(_ update: NitroChatListUpdate) {
    let trim = min(Int(update.trimFront), entries.count)
    let appended = update.rows.map(ChatListEntry.init)
    guard collectionView.window != nil else {
      entries.removeFirst(trim)
      entries.append(contentsOf: appended)
      collectionView.reloadData()
      return
    }
    let deleted = (0 ..< trim).map { IndexPath(item: $0, section: 0) }
    let firstInserted = entries.count - trim
    let inserted = (firstInserted ..< firstInserted + appended.count).map { IndexPath(item: $0, section: 0) }
    UIView.performWithoutAnimation {
      collectionView.performBatchUpdates {
        entries.removeFirst(trim)
        entries.append(contentsOf: appended)
        collectionView.deleteItems(at: deleted)
        collectionView.insertItems(at: inserted)
      }
    }
  }

  private func requestResync(seq: Double) {
    guard !awaitingReset else { return }
    awaitingReset = true
    let lastApplied = lastSeq
    NSLog("[NitroChatList] update %.0f skipped after %.0f, asking for a reset", seq, lastApplied)
    onResync?(lastApplied)
  }

  private func scrollToEnd() {
    let height = collectionView.collectionViewLayout.collectionViewContentSize.height
    let visible = collectionView.bounds.height - collectionView.contentInset.bottom
    let offset = max(0, height - visible)
    collectionView.setContentOffset(CGPoint(x: 0, y: offset), animated: false)
  }

  private func reloadForLoadedImages() {
    for entry in entries {
      entry.layout = nil
      entry.frames = nil
    }
    layout.invalidateLayout()
    collectionView.reloadData()
  }

  private func resolved(_ entry: ChatListEntry) -> (ChatRowLayout, ChatRowGeometry.Frames) {
    let rowLayout = entry.layout ?? ChatRowText.build(entry.row)
    entry.layout = rowLayout
    let frames = entry.frames ?? ChatRowGeometry.frames(for: rowLayout, width: bounds.width)
    entry.frames = frames
    return (rowLayout, frames)
  }

  func collectionView(_: UICollectionView, numberOfItemsInSection _: Int) -> Int {
    entries.count
  }

  func collectionView(_ collectionView: UICollectionView, cellForItemAt indexPath: IndexPath) -> UICollectionViewCell {
    let cell = collectionView.dequeueReusableCell(withReuseIdentifier: ChatRowCell.reuseIdentifier, for: indexPath)
    let (rowLayout, frames) = resolved(entries[indexPath.item])
    (cell as? ChatRowCell)?.configure(rowLayout, frames: frames)
    return cell
  }

  func collectionView(
    _: UICollectionView,
    layout _: UICollectionViewLayout,
    sizeForItemAt indexPath: IndexPath
  ) -> CGSize {
    CGSize(width: bounds.width, height: resolved(entries[indexPath.item]).1.height)
  }
}
