import UIKit

/// The drawn parts of one row: an optional meta line above the body, the
/// body, and the row chrome.
struct ChatRowLayout {
  let meta: NSAttributedString?
  let metaIsSingleLine: Bool
  let metaSpacing: CGFloat
  let body: NSAttributedString?
  let surface: NitroChatSurface?
  let alternate: Bool
  let moderated: Bool
}

/// Builds the attributed strings for one row with Foam's
/// getChatScale('default', 'comfortable') and getChatTextStyles metrics and
/// the Montserrat faces the app bundles. Badges, emotes and meta icons are
/// text attachments.
enum ChatRowText {
  static let bodyFontSize: CGFloat = 14
  static let bodyLineHeight: CGFloat = 21
  static let secondaryFontSize: CGFloat = 12
  static let secondaryLineHeight: CGFloat = 18
  static let emoteSize: CGFloat = 30
  static let emoteLineHeight: CGFloat = 34
  static let badgeSize: CGFloat = 18
  static let gap: CGFloat = 4
  static let metaIconSize: CGFloat = 12
  static let timestampKern: CGFloat = -0.3
  static let moderatedAlpha: CGFloat = 0.72

  static let regular = font("Montserrat-Regular", bodyFontSize, .regular)
  static let bold = font("Montserrat-Bold", bodyFontSize, .bold)
  static let secondary = font("Montserrat-Regular", secondaryFontSize, .regular)
  static let secondarySemiBold = font("Montserrat-SemiBold", secondaryFontSize, .semibold)
  static let timestampFont = UIFont(descriptor: secondary.fontDescriptor.addingAttributes([
    .featureSettings: [[
      UIFontDescriptor.FeatureKey.type: kNumberSpacingType,
      UIFontDescriptor.FeatureKey.selector: kMonospacedNumbersSelector
    ]]
  ]), size: secondaryFontSize)

  static let textColor = UIColor(hex: "#F5F5F7") ?? .white
  static let mutedColor = UIColor(hex: "#ADADB8") ?? .gray
  static let systemColor = UIColor(hex: "#98989F") ?? .gray
  static let linkColor = UIColor(hex: "#9147FF") ?? .purple

  static func build(_ row: NitroChatRow) -> ChatRowLayout {
    let meta = row.meta
    return ChatRowLayout(
      meta: meta.map(buildMeta),
      metaIsSingleLine: meta?.style == .reply,
      metaSpacing: CGFloat(meta?.spacing ?? 0),
      body: buildBody(row),
      surface: row.surface,
      alternate: row.alternate,
      moderated: row.bodyStyle == .moderated
    )
  }

  private static func font(_ name: String, _ size: CGFloat, _ weight: UIFont.Weight) -> UIFont {
    UIFont(name: name, size: size) ?? .systemFont(ofSize: size, weight: weight)
  }

  static func paragraph(lineHeight: CGFloat, truncates: Bool = false) -> NSParagraphStyle {
    let style = NSMutableParagraphStyle()
    style.minimumLineHeight = lineHeight
    style.maximumLineHeight = lineHeight
    style.lineBreakMode = truncates ? .byTruncatingTail : .byWordWrapping
    return style
  }

  private static func buildMeta(_ meta: NitroChatMeta) -> NSAttributedString {
    let style = paragraph(lineHeight: secondaryLineHeight, truncates: meta.style == .reply)
    let result = NSMutableAttributedString()
    let iconColor = UIColor(hex: meta.iconColor) ?? mutedColor
    let icon = NSTextAttachment()
    icon.image = ChatRowImageCache.shared.symbol(meta.icon, pointSize: metaIconSize, color: iconColor)
    let iconSize = icon.image?.size ?? CGSize(width: metaIconSize, height: metaIconSize)
    icon.bounds = CGRect(
      x: 0,
      y: (secondary.capHeight - iconSize.height) / 2,
      width: iconSize.width,
      height: iconSize.height
    )
    result.append(NSAttributedString(attachment: icon))
    result.addAttribute(.kern, value: gap, range: NSRange(location: 0, length: result.length))

    let labelFont = meta.style == .meta ? secondarySemiBold : secondary
    let labelColor = UIColor(hex: meta.labelColor) ?? mutedColor

    if let lead = meta.lead {
      result.append(NSAttributedString(string: lead, attributes: [
        .font: secondarySemiBold, .foregroundColor: textColor, .kern: 0
      ]))
      result.append(NSAttributedString(string: " ", attributes: [.font: secondary, .kern: gap]))
    }

    result.append(NSAttributedString(string: meta.label, attributes: [.font: labelFont, .foregroundColor: labelColor]))
    result.addAttribute(.paragraphStyle, value: style, range: NSRange(location: 0, length: result.length))
    return result
  }

  private static func buildBody(_ row: NitroChatRow) -> NSAttributedString? {
    let result = NSMutableAttributedString()
    let containsEmotes = row.tokens.contains { $0.kind == .emote }
    let style = row.bodyStyle
    let lineHeight: CGFloat = switch style {
    case .chat: containsEmotes ? emoteLineHeight : bodyLineHeight
    case .raid: secondaryLineHeight
    case .system, .notice, .moderated: bodyLineHeight
    }

    appendTimestamp(row.timestamp, style: style, to: result)
    appendBadges(row.badges, faded: style == .moderated, to: result)
    appendUsername(row, to: result)
    appendTokens(row.tokens, style: style, to: result)

    guard result.length > 0 else { return nil }
    result.addAttribute(
      .paragraphStyle,
      value: paragraph(lineHeight: lineHeight),
      range: NSRange(location: 0, length: result.length)
    )
    return result
  }

  private static func appendTimestamp(
    _ timestamp: String?,
    style: NitroChatBodyStyle,
    to result: NSMutableAttributedString
  ) {
    guard let timestamp else { return }
    let attributes: [NSAttributedString.Key: Any] = [
      .font: timestampFont, .foregroundColor: mutedColor, .kern: timestampKern
    ]
    guard style != .chat else {
      result.append(NSAttributedString(string: "\(timestamp) ", attributes: attributes))
      return
    }
    result.append(NSAttributedString(string: timestamp, attributes: attributes))
    result.addAttribute(.kern, value: gap, range: NSRange(location: result.length - 1, length: 1))
  }

  private static func appendBadges(_ badges: [String], faded: Bool, to result: NSMutableAttributedString) {
    for badge in badges {
      let attachment = NSTextAttachment()
      attachment.image = ChatRowImageCache.shared.image(for: badge, alpha: faded ? moderatedAlpha : 1)
      attachment.bounds = CGRect(x: 0, y: (regular.capHeight - badgeSize) / 2, width: badgeSize, height: badgeSize)
      let badgeText = NSMutableAttributedString(attachment: attachment)
      badgeText.addAttributes([.kern: gap, .font: regular], range: NSRange(location: 0, length: badgeText.length))
      result.append(badgeText)
    }
  }

  private static func appendUsername(_ row: NitroChatRow, to result: NSMutableAttributedString) {
    guard let username = row.username else { return }
    guard row.bodyStyle != .moderated else {
      result.append(NSAttributedString(string: "\(username): ", attributes: moderatedAttributes(
        font: bold,
        alpha: moderatedAlpha * moderatedAlpha
      )))
      return
    }
    result.append(NSAttributedString(string: "\(username): ", attributes: [
      .font: bold, .foregroundColor: UIColor(hex: row.usernameColor) ?? mutedColor
    ]))
  }

  private static func moderatedAttributes(font: UIFont, alpha: CGFloat) -> [NSAttributedString.Key: Any] {
    let color = mutedColor.withAlphaComponent(alpha)
    return [
      .font: font,
      .foregroundColor: color,
      .strikethroughStyle: NSUnderlineStyle.single.rawValue,
      .strikethroughColor: color
    ]
  }

  private static func appendTokens(
    _ tokens: [NitroChatToken],
    style: NitroChatBodyStyle,
    to result: NSMutableAttributedString
  ) {
    for token in tokens {
      switch token.kind {
      case .emote:
        result.append(emote(token))
      case .mention:
        result.append(NSAttributedString(string: token.text, attributes: [
          .font: regular, .foregroundColor: UIColor(hex: token.color ?? "") ?? textColor
        ]))
      case .link:
        result.append(NSAttributedString(string: token.text, attributes: [
          .font: regular, .foregroundColor: linkColor, .underlineStyle: NSUnderlineStyle.single.rawValue
        ]))
      case .text:
        result.append(NSAttributedString(string: token.text, attributes: textAttributes(style)))
      }
    }
  }

  private static func textAttributes(_ style: NitroChatBodyStyle) -> [NSAttributedString.Key: Any] {
    switch style {
    case .chat, .notice: [.font: regular, .foregroundColor: textColor]
    case .system: [.font: regular, .foregroundColor: systemColor]
    case .raid: [.font: secondarySemiBold, .foregroundColor: textColor]
    case .moderated: moderatedAttributes(font: regular, alpha: moderatedAlpha)
    }
  }

  private static func emote(_ token: NitroChatToken) -> NSAttributedString {
    let height = emoteSize
    let width: CGFloat = if let tokenWidth = token.width, let tokenHeight = token.height, tokenWidth > 0,
                            tokenHeight > 0 {
      height * CGFloat(tokenWidth) / CGFloat(tokenHeight)
    } else {
      height
    }
    let attachment = NSTextAttachment()
    attachment.image = ChatRowImageCache.shared.image(for: token.url ?? "")
    attachment.bounds = CGRect(x: 0, y: (regular.capHeight - height) / 2, width: width, height: height)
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
