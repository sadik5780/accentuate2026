import GiftVoucherForm from '@/components/GiftVoucherForm';
import RazorpayScript from '@/components/RazorpayScript';

export const metadata = { title: 'Gift Voucher' };

export default function GiftVoucherPage() {
  return (
    <>
      <RazorpayScript />
      <section className="container-x page">
        <div className="page__header">
          <div className="hairline" style={{ margin: '0 auto 1.5rem' }} />
          <div className="page__eyebrow">Gift Voucher</div>
          <h1 className="page__title">A table, gifted.</h1>
          <p className="page__lead">
            Treat someone to an evening. Vouchers are delivered digitally and redeemable against any reservation.
          </p>
        </div>
        <div className="form-card">
          <GiftVoucherForm />
        </div>
      </section>
    </>
  );
}
