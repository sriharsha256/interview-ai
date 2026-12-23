export default function SkillChips({ skills, variant = 'matched', emptyText }) {
  if (!skills || skills.length === 0) {
    return <p className="muted">{emptyText}</p>;
  }
  return (
    <ul className="chip-list">
      {skills.map((skill) => (
        <li key={skill} className={`chip chip-${variant}`}>{skill}</li>
      ))}
    </ul>
  );
}
