import AppKit
let apps: [(String, String)] = [
  ("activity", "/System/Applications/Utilities/Activity Monitor.app"),
  ("calendar", "/System/Applications/Calendar.app"),
  ("finder", "/System/Library/CoreServices/Finder.app"),
  ("mail", "/System/Applications/Mail.app"),
  ("maps", "/System/Applications/Maps.app"),
  ("messages", "/System/Applications/Messages.app"),
  ("music", "/System/Applications/Music.app"),
  ("notes", "/System/Applications/Notes.app"),
  ("photos", "/System/Applications/Photos.app"),
  ("safari", "/System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app"),
  ("textedit", "/System/Applications/TextEdit.app"),
  ("tv", "/System/Applications/TV.app"),
]
let out = CommandLine.arguments[1]
for (name, path) in apps {
  guard FileManager.default.fileExists(atPath: path) else { print("missing", path); continue }
  let img = NSWorkspace.shared.icon(forFile: path)
  let size = NSSize(width: 512, height: 512)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 512, pixelsHigh: 512, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  img.draw(in: NSRect(origin: .zero, size: size))
  NSGraphicsContext.restoreGraphicsState()
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(out)/\(name).png"))
  print("ok", name)
}
