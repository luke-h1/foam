import UIKit

/// Posted on the main thread once the marker row is laid out. The bench
/// probe pod observes it; this pod cannot import that pod because its
/// C++ interop mode conflicts with ExpoModulesCore's headers.
public let chatListMountedNotification = Notification.Name("foam.bench.chat-list-mounted")

final class ChatRowCell: UICollectionViewCell {
  static let reuseIdentifier = "ChatRowCell"
  let label = UILabel()

  override init(frame: CGRect) {
    super.init(frame: frame)
    label.numberOfLines = 0
    label.lineBreakMode = .byWordWrapping
    contentView.addSubview(label)
  }

  @available(*, unavailable)
  required init?(coder _: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    label.frame = contentView.bounds.inset(by: ChatListView.rowInsets)
  }
}

/// A UICollectionView of chat rows. Each update diffs the row ids, applies
/// the deletes at the front and the inserts at the end that a chat window
/// produces, keeps the newest row at the bottom, and stamps the bench probe
/// once the marker row is laid out.
final class ChatListView: UIView, UICollectionViewDataSource, UICollectionViewDelegateFlowLayout {
  static let rowInsets = UIEdgeInsets(top: 5, left: 8, bottom: 5, right: 8)

  private let layout = UICollectionViewFlowLayout()
  private let collectionView: UICollectionView
  private var rows: [NitroChatRow] = []
  private var texts: [String: NSAttributedString] = [:]
  private var heights: [String: CGFloat] = [:]
  private var measuredWidth: CGFloat = 0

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
      heights.removeAll()
      layout.invalidateLayout()
    }
  }

  func apply(rows newRows: [NitroChatRow], marker: String?) {
    let oldIds = rows.map(\.id)
    let newIds = newRows.map(\.id)
    rows = newRows

    var kept = Set(newIds)
    texts = texts.filter { kept.contains($0.key) }
    heights = heights.filter { kept.contains($0.key) }
    kept.removeAll()

    if let update = windowUpdate(oldIds: oldIds, newIds: newIds), collectionView.window != nil {
      UIView.performWithoutAnimation {
        collectionView.performBatchUpdates({
          if !update.deletedFront.isEmpty {
            collectionView.deleteItems(at: update.deletedFront.map { IndexPath(item: $0, section: 0) })
          }
          if !update.insertedEnd.isEmpty {
            collectionView.insertItems(at: update.insertedEnd.map { IndexPath(item: $0, section: 0) })
          }
        })
      }
    } else {
      collectionView.reloadData()
    }

    collectionView.layoutIfNeeded()
    scrollToEnd()
    collectionView.layoutIfNeeded()

    if let marker {
      NotificationCenter.default.post(name: chatListMountedNotification, object: marker)
    }
  }

  private struct WindowUpdate {
    let deletedFront: [Int]
    let insertedEnd: [Int]
  }

  /// Chat windows change by dropping rows at the front and adding rows at the
  /// end. Anything else reloads.
  private func windowUpdate(oldIds: [String], newIds: [String]) -> WindowUpdate? {
    guard !oldIds.isEmpty, !newIds.isEmpty,
          let firstKept = oldIds.firstIndex(where: { $0 == newIds.first }) else { return nil }
    let keptOld = oldIds[firstKept...]
    guard keptOld.count <= newIds.count, Array(newIds.prefix(keptOld.count)) == Array(keptOld) else { return nil }
    let deletedFront = Array(0 ..< firstKept)
    let insertedEnd = Array(keptOld.count ..< newIds.count)
    return WindowUpdate(deletedFront: deletedFront, insertedEnd: insertedEnd)
  }

  private func scrollToEnd() {
    let height = collectionView.collectionViewLayout.collectionViewContentSize.height
    let visible = collectionView.bounds.height - collectionView.contentInset.bottom
    let offset = max(0, height - visible)
    collectionView.setContentOffset(CGPoint(x: 0, y: offset), animated: false)
  }

  private func reloadForLoadedImages() {
    texts.removeAll()
    heights.removeAll()
    layout.invalidateLayout()
    collectionView.reloadData()
  }

  private func text(for row: NitroChatRow) -> NSAttributedString {
    if let cached = texts[row.id] {
      return cached
    }
    let built = ChatRowText.build(row)
    texts[row.id] = built
    return built
  }

  private func height(for row: NitroChatRow) -> CGFloat {
    if let cached = heights[row.id] {
      return cached
    }
    let width = max(1, bounds.width - Self.rowInsets.left - Self.rowInsets.right)
    let measured = text(for: row).boundingRect(
      with: CGSize(width: width, height: .greatestFiniteMagnitude),
      options: [.usesLineFragmentOrigin, .usesFontLeading],
      context: nil
    ).height
    let height = ceil(measured) + Self.rowInsets.top + Self.rowInsets.bottom
    heights[row.id] = height
    return height
  }

  func collectionView(_: UICollectionView, numberOfItemsInSection _: Int) -> Int {
    rows.count
  }

  func collectionView(_ collectionView: UICollectionView, cellForItemAt indexPath: IndexPath) -> UICollectionViewCell {
    let cell = collectionView.dequeueReusableCell(withReuseIdentifier: ChatRowCell.reuseIdentifier, for: indexPath)
    (cell as? ChatRowCell)?.label.attributedText = text(for: rows[indexPath.item])
    return cell
  }

  func collectionView(
    _: UICollectionView,
    layout _: UICollectionViewLayout,
    sizeForItemAt indexPath: IndexPath
  ) -> CGSize {
    CGSize(width: bounds.width, height: height(for: rows[indexPath.item]))
  }
}
