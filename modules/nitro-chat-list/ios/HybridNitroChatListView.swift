import NitroModules
import UIKit

final class HybridNitroChatListView: HybridNitroChatListViewSpec {
  let view = ChatListView()
  private var dirty = false

  var rows: [NitroChatRow] = [] {
    didSet { dirty = true }
  }

  var marker: String? {
    didSet { dirty = true }
  }

  func afterUpdate() {
    guard dirty else { return }
    dirty = false
    view.apply(rows: rows, marker: marker)
  }
}
