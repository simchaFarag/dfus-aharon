// הלוגו: סימן רישום (עיגול + צלב כוונון) + שם העסק
export default function Logo({ href = '#', light = false }) {
  return (
    <a href={href} className={`logo logo--reg${light ? " logo--light" : ""}`} aria-label="דפוס אהרון - לעמוד הבית">
      <span className="logo-mark" aria-hidden="true"><i /><i /><i /><i /></span>
      <span className="logo-text">דפוס <strong>אהרון</strong></span>
    </a>
  );
}
