export interface BenchMarkerStamp {
  /**
   * Wall-clock milliseconds when the main thread applied the marker's props.
   */
  mountMs: number;
  /**
   * Wall-clock milliseconds when the first display refresh after that mount
   * reaches the screen.
   */
  presentMs: number;
}

export interface BenchProbeNativeModule {
  expect(marker: string): Promise<void>;
  waitForMarker(marker: string): Promise<BenchMarkerStamp>;
  startFrameProbe(): Promise<void>;
  stopFrameProbe(): Promise<number[]>;
}
