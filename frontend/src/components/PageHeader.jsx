import { Leaf } from "lucide-react";

export default function PageHeader({ eyebrow, title, subtitle, icon: Icon = Leaf }) {
  return (
    <div className="module-page-header">
      {eyebrow && (
        <span className="eyebrow">
          <Icon size={15} />
          {eyebrow}
        </span>
      )}
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}
