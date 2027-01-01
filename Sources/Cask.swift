import UIKit

enum AnimationStyle: Int {
    case none
    case fade
    case flip
    case bounce
    case color
    case permanentColor
    case glitch
    case helix
    case rotate
    case zoom
    case drop
    case stretch
    case slide
    case shake
    case swing
    case jiggle
}

// Modified to keep all effects removable without mutating the cell's model layer.
struct Cask {
    static let layerKey = "com.ryannair05.cask3.effect"
    let animateAlways: Bool
    let animation: @MainActor (UITableViewCell) -> Void

    init(animStyle: AnimationStyle, duration: Double, animateAlways: Bool) {
        self.animateAlways = animateAlways
        animation = { cell in
            guard duration.isFinite, duration > 0 else { return }
            let layer = cell.layer
            let effect: CAPropertyAnimation
            switch animStyle {
            case .none:
                return
            case .fade:
                let fade = CABasicAnimation(keyPath: "opacity")
                fade.fromValue = 0
                fade.toValue = layer.opacity
                effect = fade
            case .color, .permanentColor:
                let color = CABasicAnimation(keyPath: "backgroundColor")
                color.fromValue = UIColor(red: .random(in: 0...1), green: .random(in: 0...1),
                                          blue: .random(in: 0...1), alpha: 1).cgColor
                color.toValue = layer.backgroundColor ?? UIColor.clear.cgColor
                if animStyle == .permanentColor {
                    color.autoreverses = true
                    color.repeatCount = .infinity
                }
                effect = color
            case .shake, .swing, .jiggle:
                let frames = CAKeyframeAnimation(keyPath: animStyle == .jiggle ? "transform.rotation.z" : "position.x")
                frames.isAdditive = true
                if animStyle == .shake {
                    frames.values = [0, 10, -10, 10, -5, 5, -5, 0]
                } else if animStyle == .swing {
                    frames.values = [0, 40, -50, 30, 0]
                    frames.keyTimes = [0, 0.16, 0.5, 0.83, 1]
                } else {
                    frames.values = [0, -0.075, 0.075, -0.075, 0.075, 0]
                }
                effect = frames
            default:
                let start: CATransform3D
                switch animStyle {
                case .flip: start = CATransform3DMakeRotation(.pi, 1, 0, 0)
                case .helix:
                    let offset = CATransform3DMakeTranslation(0, layer.bounds.height / 2, 0)
                    start = CATransform3DRotate(offset, .pi, 0, 1, 0)
                case .rotate: start = CATransform3DMakeRotation(360, 0, 0, 1)
                case .zoom: start = CATransform3DMakeScale(5, 5, 1)
                case .drop: start = CATransform3DMakeTranslation(0, -150, 0)
                case .slide: start = CATransform3DMakeTranslation(layer.bounds.width, 0, 0)
                case .glitch: start = CATransform3DMakeScale(0.3, 0.5, 1)
                case .stretch, .bounce: start = CATransform3DMakeScale(0.01, 1, 1)
                default: return
                }
                let move: CABasicAnimation
                if animStyle == .bounce || animStyle == .glitch {
                    let spring = CASpringAnimation(keyPath: "transform")
                    spring.damping = animStyle == .bounce ? 10 : 4
                    spring.initialVelocity = 10
                    spring.speed = Float(spring.settlingDuration / duration)
                    move = spring
                } else {
                    move = CABasicAnimation(keyPath: "transform")
                }
                move.fromValue = NSValue(caTransform3D: CATransform3DConcat(start, layer.transform))
                move.toValue = NSValue(caTransform3D: layer.transform)
                effect = move
            }
            if let spring = effect as? CASpringAnimation {
                spring.duration = spring.settlingDuration
            } else {
                effect.duration = duration
                effect.timingFunction = CAMediaTimingFunction(name: animStyle == .permanentColor ? .linear : .easeOut)
            }
            layer.add(effect, forKey: Self.layerKey)
        }
    }
}
