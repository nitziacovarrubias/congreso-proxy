import "./Table.css";

export default function Table({ children }: { children: React.ReactNode }) {
    return <div className="tableWrap">{children}</div>;
}