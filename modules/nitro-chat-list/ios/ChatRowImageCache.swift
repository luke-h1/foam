import ImageIO
import UIKit

/// Decodes the first frame of every badge and emote once per URL. Static
/// frames only: the bench runs both hosts with emote animation off.
final class ChatRowImageCache {
  static let shared = ChatRowImageCache()

  private var images: [String: UIImage] = [:]
  private var fadedImages: [String: UIImage] = [:]
  private var symbols: [String: UIImage] = [:]
  private var pending: Set<String> = []
  private let decodeQueue = DispatchQueue(
    label: "foam.chat-row-image.decode",
    qos: .userInitiated,
    attributes: .concurrent
  )
  var onLoaded: (() -> Void)?

  func image(for url: String) -> UIImage? {
    if let cached = images[url] {
      return cached
    }
    guard !pending.contains(url), let remote = URL(string: url) else {
      return nil
    }
    pending.insert(url)
    URLSession.shared.dataTask(with: remote) { data, _, _ in
      guard let data else {
        DispatchQueue.main.async { self.pending.remove(url) }
        return
      }
      self.decodeQueue.async {
        let image = Self.decodeFirstFrame(data)
        DispatchQueue.main.async {
          self.pending.remove(url)
          if let image {
            self.images[url] = image
            self.onLoaded?()
          }
        }
      }
    }.resume()
    return nil
  }

  func image(for url: String, alpha: CGFloat) -> UIImage? {
    guard alpha < 1 else { return image(for: url) }
    if let cached = fadedImages[url] {
      return cached
    }
    guard let source = image(for: url) else { return nil }
    let faded = UIGraphicsImageRenderer(size: source.size, format: source.imageRendererFormat).image { _ in
      source.draw(at: .zero, blendMode: .normal, alpha: alpha)
    }
    fadedImages[url] = faded
    return faded
  }

  func symbol(_ name: String, pointSize: CGFloat, color: UIColor) -> UIImage? {
    let key = "\(name)|\(pointSize)|\(color.description)"
    if let cached = symbols[key] {
      return cached
    }
    let configuration = UIImage.SymbolConfiguration(pointSize: pointSize)
    let symbol = UIImage(systemName: name, withConfiguration: configuration)?
      .withTintColor(color, renderingMode: .alwaysOriginal)
    symbols[key] = symbol
    return symbol
  }

  private static func decodeFirstFrame(_ data: Data) -> UIImage? {
    guard let source = CGImageSourceCreateWithData(data as CFData, nil),
          let cgImage = CGImageSourceCreateImageAtIndex(source, 0, nil)
    else {
      return UIImage(data: data)
    }
    return UIImage(cgImage: cgImage)
  }
}
