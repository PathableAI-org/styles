import '@pathableai/styles/css/shared-form-control.css'
import '@pathableai/styles/css/hint.css'

export function FormFieldRequiredMarker() {
  return (
    <abbr title="required" className="pathable-hint pathable-hint--required">
      *
    </abbr>
  )
}
