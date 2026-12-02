import UIKit

/// One chat row: a meta line, the body, and the surface, accent bar and
/// strike line that `ChatRowSurface` and `StackedMessageLine` draw.
final class ChatRowCell: UICollectionViewCell {
  static let reuseIdentifier = "ChatRowCell"
  static let alternatingColor = UIColor(white: 1, alpha: 0.03)

  private let surfaceView = UIView()
  private let accentView = UIView()
  private let metaLabel = UILabel()
  private let bodyLabel = UILabel()
  private let strikeView = UIView()
  private var frames: ChatRowGeometry.Frames?

  override init(frame: CGRect) {
    super.init(frame: frame)
    metaLabel.lineBreakMode = .byWordWrapping
    bodyLabel.numberOfLines = 0
    bodyLabel.lineBreakMode = .byWordWrapping
    strikeView.backgroundColor = ChatRowText.mutedColor.withAlphaComponent(ChatRowText.moderatedAlpha)
    for view in [surfaceView, accentView, metaLabel, bodyLabel, strikeView] {
      contentView.addSubview(view)
    }
  }

  @available(*, unavailable)
  required init?(coder _: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  func configure(_ layout: ChatRowLayout, frames: ChatRowGeometry.Frames) {
    self.frames = frames
    metaLabel.attributedText = layout.meta
    metaLabel.numberOfLines = layout.metaIsSingleLine ? 1 : 0
    metaLabel.isHidden = layout.meta == nil
    bodyLabel.attributedText = layout.body
    bodyLabel.isHidden = layout.body == nil
    strikeView.isHidden = !layout.moderated

    if let surface = layout.surface {
      let accent = UIColor(hex: surface.accent) ?? ChatRowText.mutedColor
      surfaceView.backgroundColor = accent.withAlphaComponent(CGFloat(surface.alpha))
      accentView.backgroundColor = accent
      accentView.isHidden = false
    } else {
      surfaceView.backgroundColor = layout.alternate ? Self.alternatingColor : .clear
      accentView.isHidden = true
    }
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let frames else { return }
    surfaceView.frame = frames.surface
    accentView.frame = CGRect(
      x: 0,
      y: frames.surface.minY,
      width: ChatRowGeometry.accentWidth,
      height: frames.surface.height
    )
    metaLabel.frame = frames.meta
    bodyLabel.frame = frames.body
    strikeView.frame = CGRect(x: frames.body.minX, y: frames.body.midY - 0.5, width: frames.body.width, height: 1)
  }
}

/// Row insets from `getChatTextStyles().row` and `.surface`. A row with a
/// surface gets a 2 pt margin, a 2 pt accent bar and 4 pt vertical padding.
enum ChatRowGeometry {
  static let accentWidth: CGFloat = 2

  struct Frames {
    let surface: CGRect
    let meta: CGRect
    let body: CGRect
    let height: CGFloat
  }

  static func frames(for layout: ChatRowLayout, width: CGFloat) -> Frames {
    let hasSurface = layout.surface != nil
    let margin: CGFloat = hasSurface ? 2 : 0
    let paddingVertical: CGFloat = hasSurface ? 4 : 5
    let left: CGFloat = hasSurface ? accentWidth + 8 : 8
    let contentWidth = max(1, width - left - 8)

    var y = margin + paddingVertical
    var metaFrame = CGRect.zero
    if let meta = layout.meta {
      let height = layout.metaIsSingleLine ? ChatRowText.secondaryLineHeight : measure(meta, width: contentWidth)
      metaFrame = CGRect(x: left, y: y, width: contentWidth, height: height)
      y += height + layout.metaSpacing
    }

    var bodyFrame = CGRect(x: left, y: y, width: contentWidth, height: 0)
    if let body = layout.body {
      bodyFrame.size.height = measure(body, width: contentWidth)
      y += bodyFrame.height
    }

    let height = y + paddingVertical + margin
    let surface = CGRect(x: 0, y: margin, width: width, height: height - margin * 2)
    return Frames(surface: surface, meta: metaFrame, body: bodyFrame, height: height)
  }

  private static func measure(_ text: NSAttributedString, width: CGFloat) -> CGFloat {
    ceil(text.boundingRect(
      with: CGSize(width: width, height: .greatestFiniteMagnitude),
      options: [.usesLineFragmentOrigin, .usesFontLeading],
      context: nil
    ).height)
  }
}
