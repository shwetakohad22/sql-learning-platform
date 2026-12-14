export const ComingSoonPage = ({ title, phase }: { title: string; phase: number }) => (
  <div className="page">
    <h2>{title}</h2>
    <p className="muted">Ye page Phase {phase} mein banega. Abhi placeholder hai. 🚧</p>
  </div>
);
