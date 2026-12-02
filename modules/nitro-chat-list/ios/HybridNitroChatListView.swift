import NitroModules
import UIKit

final class HybridNitroChatListView: HybridNitroChatListViewSpec {
  let view = ChatListView()
  private var dirty = false

  var update = NitroChatListUpdate(seq: 0, reset: true, trimFront: 0, rows: []) {
    didSet { dirty = true }
  }

  var marker: String? {
    didSet { dirty = true }
  }

  var onResync: ((_ lastSeq: Double) -> Void)? {
    didSet { view.onResync = onResync }
  }

  func afterUpdate() {
    guard dirty else { return }
    dirty = false
    view.apply(update, marker: marker)
  }
}
