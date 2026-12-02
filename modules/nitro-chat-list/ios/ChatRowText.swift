import UIKit

/// Builds one attributed string per row: Foam's getChatScale('default',
/// 'comfortable') metrics, the Montserrat faces the app bundles, badges and
/// emotes as text attachments.
enum ChatRowText {
  static let bodyFontSize: CGFloat = 14
  static let bodyLineHeight: CGFloat = 21
  static let secondaryFontSize: CGFloat = 12
  static let emoteSize: CGFloat = 30
  static let emoteLineHeight: CGFloat = 34
  static let badgeSize: CGFloat = 18

  static let bodyFont = UIFont(name: "Montserrat-Medium", size: bodyFontSize) ?? .systemFont(
    ofSize: bodyFontSize,
    weight: .medium
  )
  static let boldFont = UIFont(name: "Montserrat-Bold", size: bodyFontSize) ?? .systemFont(
    ofSize: bodyFontSize,
    weight: .bold
  )
  static let secondaryFont = UIFont(name: "Montserrat-Medium", size: secondaryFontSize) ?? .systemFont(
    ofSize: secondaryFontSize,
    weight: .medium
  )

  static let textColor = UIColor(red: 0xF5 / 255, green: 0xF5 / 255, blue: 0xF7 / 255, alpha: 1)
  static let mutedColor = UIColor(red: 0xAD / 255, green: 0xAD / 255, blue: 0xB8 / 255, alpha: 1)
  static let linkColor = UIColor(red: 0x91 / 255, green: 0x47 / 255, blue: 0xFF / 255, alpha: 1)

  static func build(_ row: NitroChatRow) -> NSAttributedString {
    let containsEmotes = row.tokens.contains { $0.kind == .emote }
    let paragraph = NSMutableParagraphStyle()
    let lineHeight = containsEmotes ? emoteLineHeight : bodyLineHeight
    paragraph.minimumLineHeight = lineHeight
    paragraph.maximumLineHeight = lineHeight
    paragraph.lineBreakMode = .byWordWrapping

    let result = NSMutableAttributedString()

    if let timestamp = row.timestamp {
      result.append(NSAttributedString(string: "\(timestamp) ", attributes: [
        .font: secondaryFont, .foregroundColor: mutedColor, .paragraphStyle: paragraph
      ]))
    }

    for badge in row.badges {
      result.append(attachment(url: badge, width: badgeSize, height: badgeSize, font: bodyFont))
      result.append(NSAttributedString(string: " ", attributes: [.font: bodyFont, .paragraphStyle: paragraph]))
    }

    result.append(NSAttributedString(string: "\(row.username): ", attributes: [
      .font: boldFont, .foregroundColor: UIColor(hex: row.usernameColor) ?? mutedColor, .paragraphStyle: paragraph
    ]))

    for token in row.tokens {
      switch token.kind {
      case .emote:
        let height = emoteSize
        let width: CGFloat = if let w = token.width, let h = token.height, h > 0 {
          (height * CGFloat(w) / CGFloat(h)).rounded()
        } else {
          height
        }
        result.append(attachment(url: token.url ?? "", width: width, height: height, font: bodyFont))
        result.append(NSAttributedString(string: " ", attributes: [.font: bodyFont, .paragraphStyle: paragraph]))
      case .mention:
        result.append(NSAttributedString(string: "\(token.text) ", attributes: [
          .font: bodyFont, .foregroundColor: UIColor(hex: token.color ?? "") ?? textColor, .paragraphStyle: paragraph
        ]))
      case .link:
        result.append(NSAttributedString(string: "\(token.text) ", attributes: [
          .font: bodyFont, .foregroundColor: linkColor, .underlineStyle: NSUnderlineStyle.single.rawValue,
          .paragraphStyle: paragraph
        ]))
      case .text:
        result.append(NSAttributedString(string: token.text, attributes: [
          .font: bodyFont, .foregroundColor: textColor, .paragraphStyle: paragraph
        ]))
      }
    }

    return result
  }

  private static func attachment(url: String, width: CGFloat, height: CGFloat, font: UIFont) -> NSAttributedString {
    let attachment = NSTextAttachment()
    attachment.image = ChatRowImageCache.shared.image(for: url)
    attachment.bounds = CGRect(x: 0, y: (font.capHeight - height) / 2, width: width, height: height)
    return NSAttributedString(attachment: attachment)
  }
}

extension UIColor {
  convenience init?(hex: String) {
    var value = hex.trimmingCharacters(in: .whitespaces)
    guard value.hasPrefix("#") else { return nil }
    value.removeFirst()
    guard value.count == 6, let rgb = UInt32(value, radix: 16) else { return nil }
    self.init(
      red: CGFloat((rgb >> 16) & 0xFF) / 255,
      green: CGFloat((rgb >> 8) & 0xFF) / 255,
      blue: CGFloat(rgb & 0xFF) / 255,
      alpha: 1
    )
  }
}
