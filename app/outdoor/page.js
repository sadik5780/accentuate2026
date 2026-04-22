import OutdoorRequestForm from '@/components/OutdoorRequestForm';

export const metadata = { title: 'Outdoor Events' };

export default function OutdoorPage() {
  return (
    <section className="container-x page">
      <div className="page__header">
        <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
        <div className="page__eyebrow">Outdoor Events</div>
        <h1 className="page__title">Bring the table to you</h1>
        <p className="page__lead">
          Private dinners, anniversaries, intimate celebrations. Share a few details and we'll reach out with a proposal.
        </p>
      </div>
      <div className="form-card">
        <OutdoorRequestForm />
      </div>
    </section>
  );
}
