// swift tools/film.swift <folder with 0000.jpg, 0001.jpg ...> <out.mp4> [pictures a second, 30]   A film from pictures with what macOS itself has, for when ffmpeg is missing or broken.
import AVFoundation; import AppKit
let a = CommandLine.arguments, dir = a[1], out = URL(fileURLWithPath: a[2]), fps = Int32(a.count > 3 ? a[3] : "30")!
let files = try FileManager.default.contentsOfDirectory(atPath: dir).filter { $0.hasSuffix(".jpg") }.sorted()
func pic(_ f: String) -> CGImage { NSImage(contentsOfFile: dir + "/" + f)!.cgImage(forProposedRect: nil, context: nil, hints: nil)! }
let one = pic(files[0]), w = one.width, h = one.height; try? FileManager.default.removeItem(at: out)
let writer = try AVAssetWriter(outputURL: out, fileType: .mp4), input = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h, AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 60_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel]])
let from = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB, kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h])
input.expectsMediaDataInRealTime = false; writer.add(input); writer.startWriting(); writer.startSession(atSourceTime: .zero)
for (i, f) in files.enumerated() { autoreleasepool {
  while !input.isReadyForMoreMediaData { usleep(2000) }
  var b: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, from.pixelBufferPool!, &b); CVPixelBufferLockBaseAddress(b!, [])
  let c = CGContext(data: CVPixelBufferGetBaseAddress(b!), width: w, height: h, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(b!), space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)!
  c.draw(pic(f), in: CGRect(x: 0, y: 0, width: w, height: h)); CVPixelBufferUnlockBaseAddress(b!, []); from.append(b!, withPresentationTime: CMTime(value: Int64(i), timescale: fps)) } }
input.markAsFinished(); let done = DispatchSemaphore(value: 0); writer.finishWriting { done.signal() }; done.wait()
if writer.status != .completed { print(writer.error ?? "no film"); exit(1) }
