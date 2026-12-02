import ExpoModulesCore

final class BenchMarkerView: ExpoView {}

public class BenchProbeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BenchProbe")

    AsyncFunction("expect") { (marker: String) in
      BenchProbeClock.shared.expect(marker)
    }.runOnQueue(.main)

    AsyncFunction("waitForMarker") { (marker: String, promise: Promise) in
      BenchProbeClock.shared.wait(marker) { mountMs, presentMs in
        promise.resolve(["mountMs": mountMs, "presentMs": presentMs])
      }
    }.runOnQueue(.main)

    AsyncFunction("startFrameProbe") {
      BenchProbeClock.shared.startFrameProbe()
    }.runOnQueue(.main)

    AsyncFunction("stopFrameProbe") { () -> [Double] in
      BenchProbeClock.shared.stopFrameProbe()
    }.runOnQueue(.main)

    View(BenchMarkerView.self) {
      Prop("marker") { (_: BenchMarkerView, marker: String) in
        BenchProbeClock.shared.recordMount(marker)
      }
    }
  }
}
