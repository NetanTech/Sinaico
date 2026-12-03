import { AppLayout } from "../layouts/AppLayout";
import "./Dashboard.css";

export function Placeholder({ title }: { title: string }) {
  return (
    <AppLayout breadcrumb={<strong>{title}</strong>}>
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p className="subtitle">This screen is part of the navigation shell for the prototype.</p>
        </div>
      </div>
    </AppLayout>
  );
}
