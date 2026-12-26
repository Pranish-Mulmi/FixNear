import Icon from './icons.jsx';
export default function Logo({ size = 22 }) {
  return (
    <span className="logo" style={{ fontSize: size * 0.62 }}>
      <span className="logo-mark" style={{ width: size, height: size }}><Icon name="receipt" size={size * 0.62} /></span>
      <span className="logo-word">Fix<b>Near</b></span>
    </span>
  );
}
