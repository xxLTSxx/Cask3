// Modified for iOS 15+ rootless. Validate both hooks before installation.
import UIKit
import libroot

private typealias Prepare = @convention(c) (UITableView, Selector, Int, AnyObject?, Bool) -> AnyObject?
private typealias Reuse = @convention(c) (UITableViewCell, Selector) -> Void
private var prepareOriginal: Prepare?
private var reuseOriginal: Reuse?
private var animater = Cask(animStyle: .stretch, duration: 0.5, animateAlways: false)

private func encoding(_ raw: UnsafeMutablePointer<CChar>?) -> String? {
    guard let raw = raw else { return nil }
    defer { free(raw) }
    return String(cString: raw)
}

private func matches(_ method: Method, result: String, args: [String]) -> Bool {
    guard Int(method_getNumberOfArguments(method)) == args.count,
          encoding(method_copyReturnType(method)) == result else { return false }
    for (i, expected) in args.enumerated() {
        guard encoding(method_copyArgumentType(method, UInt32(i))) == expected else { return false }
    }
    return true
}

private final class Presentation {
    weak var owner: UITableView?
    let path: IndexPath
    init(_ owner: UITableView, _ path: IndexPath) {
        self.owner = owner
        self.path = path
    }
}
private var presentationKey: UInt8 = 0

private func current(_ cell: UITableViewCell) -> Presentation? {
    objc_getAssociatedObject(cell, &presentationKey) as? Presentation
}

private func cancel(_ cell: UITableViewCell) {
    guard current(cell) != nil else { return }
    objc_setAssociatedObject(cell, &presentationKey, nil, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    cell.layer.removeAnimation(forKey: Cask.layerKey)
}

private let reuseCell: Reuse = { cell, cmd in
    if Thread.isMainThread { cancel(cell) }
    reuseOriginal?(cell, cmd)
}

private let prepareCell: Prepare = { table, cmd, row, path, display in
    let result = prepareOriginal?(table, cmd, row, path, display)
    guard Thread.isMainThread, let cell = result as? UITableViewCell,
          let path = path as? NSIndexPath, path.length == 2 else { return result }
    let index = path as IndexPath
    if let old = current(cell) {
        if old.owner === table && old.path == index { return cell }
        cancel(cell)
    }
    guard display, animater.animateAlways || table.isDragging || table.isDecelerating else { return cell }
    let ticket = Presentation(table, index)
    objc_setAssociatedObject(cell, &presentationKey, ticket, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    DispatchQueue.main.async { [weak table, weak cell] in
        guard let cell = cell, current(cell) === ticket else { return }
        guard let table = table, cell.window != nil, table.indexPath(for: cell) == index else {
            cancel(cell)
            return
        }
        animater.animation(cell)
    }
    return cell
}

let loadPrefs: CFNotificationCallback = {_, _, _, _, _ in
    if !Thread.isMainThread {
        DispatchQueue.main.async { reloadCaskPreferences() }
        return
    }
    reloadCaskPreferences()
}

private func reloadCaskPreferences() {
    guard let prefs = NSDictionary(contentsOfFile: jbRootPath("/var/mobile/Library/Preferences/com.ryannair05.cask3.plist")) else { return }
    var animStyle = prefs["style"] as? Int ?? 11
    var duration = prefs["duration"] as? Double ?? 0.5
    var animateAlways = prefs["animateAlways"] as? Bool ?? false

    if let bundleIdentifier = Bundle.main.bundleIdentifier, let appSettings = prefs[bundleIdentifier] as? NSDictionary {
        animStyle = appSettings["style"] as? Int ?? animStyle
        duration = appSettings["duration"] as? Double ?? duration
        animateAlways = appSettings["animateAlways"] as? Bool ?? animateAlways
    }

    let animationStyle = AnimationStyle(rawValue: animStyle) ?? .stretch
    animater = Cask(animStyle:animationStyle, duration:duration, animateAlways:animateAlways)
}

@_cdecl("cask_init") func initCask() {
    guard Thread.isMainThread else {
        DispatchQueue.main.async { initCask() }
        return
    }
    let selector = NSSelectorFromString("_createPreparedCellForGlobalRow:withIndexPath:willDisplay:")
    guard prepareOriginal == nil, reuseOriginal == nil,
          let method = class_getInstanceMethod(UITableView.self, selector),
          matches(method, result: "@", args: ["@", ":", "q", "@", "B"]),
          let reuse = class_getInstanceMethod(UITableViewCell.self, #selector(UITableViewCell.prepareForReuse)),
          matches(reuse, result: "v", args: ["@", ":"]) else { return }
    CFNotificationCenterAddObserver(CFNotificationCenterGetDarwinNotifyCenter(), nil, loadPrefs, "com.ryannair05.cask3/prefsupdated" as CFString, nil, .coalesce)
    reloadCaskPreferences()
    reuseOriginal = unsafeBitCast(method_setImplementation(reuse, unsafeBitCast(reuseCell, to: IMP.self)), to: Reuse.self)
    prepareOriginal = unsafeBitCast(method_setImplementation(method, unsafeBitCast(prepareCell, to: IMP.self)), to: Prepare.self)
}
