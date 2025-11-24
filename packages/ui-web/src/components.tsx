import React from "react";

type BaseProps = {
  children?: React.ReactNode;
  id?: string;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  label?: string;
  headline?: string;
  subheadline?: string;
  description?: string;
  value?: unknown;
  data?: unknown;
  tone?: string;
  gap?: number | string;
  columns?: number | string;
};

type ButtonProps = BaseProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    label?: string;
  };

type FormProps = BaseProps & React.FormHTMLAttributes<HTMLFormElement>;
type InputProps = BaseProps & React.InputHTMLAttributes<HTMLInputElement>;

const shellStyle: React.CSSProperties = {
  border: "1px dashed #d3d9e3",
  background: "#f8fafc",
  color: "#0f172a",
  borderRadius: 10,
  padding: 12
};

function PlaceholderChrome({
  type,
  label,
  id,
  children,
  className,
  style
}: {
  type: string;
  label?: string;
  id?: string;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div data-component={type} className={className} style={{ ...shellStyle, ...style }}>
      <div style={{ fontSize: 11, letterSpacing: 0.4, fontWeight: 700, textTransform: "uppercase", marginBottom: 6 }}>
        {label ?? type}
        {id ? ` - ${id}` : ""}
      </div>
      {children ?? <div style={{ fontSize: 13, color: "#475569" }}>Placeholder for {type}</div>}
    </div>
  );
}

export const PlaceholderScreen: React.FC<BaseProps> = ({ children, className, style }) => (
  <div data-component="screen" className={className} style={{ display: "flex", flexDirection: "column", gap: 12, ...style }}>
    {children}
  </div>
);

export const PlaceholderSection: React.FC<BaseProps> = ({ children, title, label, id, className, style }) => (
  <PlaceholderChrome type="section" label={title ?? label} id={id} className={className} style={style}>
    {title ? <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{title}</div> : null}
    {children}
  </PlaceholderChrome>
);

export const PlaceholderHero: React.FC<BaseProps> = ({ children, headline, subheadline, id, className, style }) => (
  <PlaceholderChrome
    type="hero"
    label={headline}
    id={id}
    className={className}
    style={{ background: "#e2e8f0", ...style }}
  >
    {headline ? <div style={{ fontSize: 20, fontWeight: 700 }}>{headline}</div> : null}
    {subheadline ? <div style={{ color: "#334155", marginTop: 4 }}>{subheadline}</div> : null}
    {children}
  </PlaceholderChrome>
);

export const PlaceholderHeroCompact: React.FC<BaseProps> = ({
  children,
  headline,
  subheadline,
  id,
  className,
  style
}) => (
  <PlaceholderChrome
    type="hero_compact"
    label={headline}
    id={id}
    className={className}
    style={{ background: "#e2e8f0", ...style }}
  >
    {headline ? <div style={{ fontSize: 18, fontWeight: 600 }}>{headline}</div> : null}
    {subheadline ? <div style={{ color: "#334155", marginTop: 2 }}>{subheadline}</div> : null}
    {children}
  </PlaceholderChrome>
);

export const PlaceholderButton: React.FC<ButtonProps> = ({ children, label, className, style, onClick, ...rest }) => (
  <button
    type="button"
    onClick={onClick}
    className={className}
    style={{
      padding: "10px 14px",
      borderRadius: 8,
      border: "1px solid #cbd5e1",
      background: "#fff",
      cursor: "pointer",
      fontWeight: 600,
      ...style
    }}
    {...rest}
  >
    {children ?? label ?? "Button"}
  </button>
);

export const PlaceholderAttractButton: React.FC<ButtonProps> = ({ children, label, className, style, onClick, ...rest }) => (
  <button
    type="button"
    onClick={onClick}
    className={className}
    style={{
      padding: "12px 16px",
      borderRadius: 10,
      border: "1px dashed #cbd5e1",
      background: "#eef2ff",
      cursor: "pointer",
      fontWeight: 700,
      ...style
    }}
    {...rest}
  >
    {children ?? label ?? "Attract button"}
  </button>
);

export const PlaceholderHoldButton: React.FC<ButtonProps> = ({ children, label, className, style, onClick, ...rest }) => (
  <button
    type="button"
    onClick={onClick}
    className={className}
    style={{
      padding: "10px 16px",
      borderRadius: 8,
      border: "1px solid #cbd5e1",
      background: "#f1f5f9",
      cursor: "pointer",
      fontWeight: 600,
      ...style
    }}
    {...rest}
  >
    {children ?? label ?? "Hold button"}
  </button>
);

function renderListItems(data: unknown) {
  if (!data) return [<li key="empty">Placeholder item</li>];
  const items = Array.isArray(data) ? data : (data as any).items;
  if (!Array.isArray(items) || items.length === 0) return [<li key="empty">Placeholder item</li>];
  return items.map((item: any, idx: number) => (
    <li key={item?.id ?? idx}>{item?.title ?? item?.label ?? `Item ${idx + 1}`}</li>
  ));
}

export const PlaceholderList: React.FC<BaseProps> = ({ children, data, className, style }) => (
  <PlaceholderChrome type="list" className={className} style={style}>
    <ul style={{ margin: 0, paddingLeft: 18 }}>{children ?? renderListItems(data)}</ul>
  </PlaceholderChrome>
);

export const PlaceholderListV2: React.FC<BaseProps> = ({ children, data, className, style }) => (
  <PlaceholderChrome type="list_v2" className={className} style={style}>
    <ul style={{ margin: 0, paddingLeft: 18 }}>{children ?? renderListItems(data)}</ul>
  </PlaceholderChrome>
);

export const PlaceholderTile: React.FC<BaseProps> = ({ children, label, value, data, id, className, style }) => {
  const resolvedValue = value ?? (data && typeof data === "object" ? (data as any)[label ?? id ?? ""] : undefined);
  return (
    <PlaceholderChrome type="tile" label={label} id={id} className={className} style={style}>
      {resolvedValue !== undefined ? <div style={{ fontWeight: 600 }}>{String(resolvedValue)}</div> : null}
      {children}
    </PlaceholderChrome>
  );
};

export const PlaceholderBanner: React.FC<BaseProps> = ({ children, label, description, className, style }) => (
  <PlaceholderChrome type="banner" label={label} className={className} style={style}>
    {label ? <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div> : null}
    {description ? <div style={{ color: "#334155" }}>{description}</div> : null}
    {children}
  </PlaceholderChrome>
);

export const PlaceholderCard: React.FC<BaseProps> = ({ children, title, description, className, style }) => (
  <PlaceholderChrome type="card" label={title} className={className} style={style}>
    {title ? <div style={{ fontWeight: 700, marginBottom: 4 }}>{title}</div> : null}
    {description ? <div style={{ color: "#334155", marginBottom: 6 }}>{description}</div> : null}
    {children}
  </PlaceholderChrome>
);

export const PlaceholderForm: React.FC<FormProps> = ({ children, className, style, onSubmit, ...rest }) => (
  <form onSubmit={onSubmit} className={className} style={{ display: "flex", flexDirection: "column", gap: 8, ...style }} {...rest}>
    {children ?? <PlaceholderChrome type="form" />}
  </form>
);

export const PlaceholderInput: React.FC<InputProps> = ({ className, style, onBlur, onChange, value, placeholder, ...rest }) => (
  <input
    onBlur={onBlur}
    onChange={onChange}
    className={className}
    value={value as any}
    placeholder={placeholder}
    style={{ padding: 10, borderRadius: 6, border: "1px solid #cbd5e1", ...style }}
    {...rest}
  />
);

export const PlaceholderBentoGrid: React.FC<BaseProps> = ({ children, gap, columns, className, style }) => {
  const columnCount = Number(columns ?? 2);
  return (
    <div
      data-component="bento_grid"
      className={className}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
        gap: gap ?? 12,
        ...style
      }}
    >
      {children}
    </div>
  );
};

export const PlaceholderBentoGridItem: React.FC<BaseProps> = ({ children, title, description, value, tone, className, style }) => (
  <PlaceholderChrome
    type="bento_grid_item"
    label={title}
    className={className}
    style={{ background: tone === "accent" ? "#e0f2fe" : "#f8fafc", ...style }}
  >
    {title ? <div style={{ fontWeight: 700 }}>{title}</div> : null}
    {description ? <div style={{ color: "#334155", marginTop: 4 }}>{description}</div> : null}
    {value ? <div style={{ fontWeight: 600, marginTop: 6 }}>{String(value)}</div> : null}
    {children}
  </PlaceholderChrome>
);

export const PlaceholderLoader: React.FC<BaseProps> = ({ className, style }) => (
  <PlaceholderChrome type="loader" className={className} style={style}>
    Loading placeholder...
  </PlaceholderChrome>
);

export const PlaceholderCurrencyTransfer: React.FC<BaseProps> = ({
  title,
  description,
  value,
  data,
  className,
  style
}) => {
  const amount = value ?? (data && typeof data === "object" ? (data as any).amount : undefined);
  const subtitle = description ?? (data && typeof data === "object" ? (data as any).subtitle : undefined);
  const direction = data && typeof data === "object" ? (data as any).direction : undefined;
  return (
    <PlaceholderChrome type="currency_transfer" label={title} className={className} style={style}>
      {title ? <div style={{ fontWeight: 700 }}>{title}</div> : null}
      {subtitle ? <div style={{ color: "#334155", marginTop: 2 }}>{subtitle}</div> : null}
      {amount ? (
        <div style={{ marginTop: 6, fontWeight: 700 }}>
          {direction === "out" ? "-" : direction === "in" ? "+" : ""} {String(amount)}
        </div>
      ) : null}
    </PlaceholderChrome>
  );
};

export const PlaceholderProfileDropdown: React.FC<BaseProps> = ({ title, description, className, style }) => (
  <PlaceholderChrome type="profile_dropdown" label={title} className={className} style={style}>
    {title ?? "Profile dropdown"}
    {description ? <div style={{ color: "#334155" }}>{description}</div> : null}
  </PlaceholderChrome>
);

export const PlaceholderToolbar: React.FC<BaseProps> = ({ children, className, style }) => (
  <PlaceholderChrome type="toolbar" className={className} style={style}>
    {children ?? <div style={{ fontSize: 13, color: "#475569" }}>Toolbar placeholder</div>}
  </PlaceholderChrome>
);

export const PlaceholderSmoothTab: React.FC<BaseProps> = ({ children, title, className, style }) => (
  <PlaceholderChrome type="smooth_tab" label={title} className={className} style={style}>
    {children ?? <div>Tab content</div>}
  </PlaceholderChrome>
);

export const PlaceholderSmoothDrawer: React.FC<BaseProps> = ({ children, title, className, style }) => (
  <PlaceholderChrome type="smooth_drawer" label={title} className={className} style={style}>
    {children ?? <div>Drawer content</div>}
  </PlaceholderChrome>
);
