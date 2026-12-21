export default function Card({ className = '', children, as: Component = 'div', ...props }) {
  return (
    <Component className={`card ${className}`} {...props}>
      {children}
    </Component>
  )
}
