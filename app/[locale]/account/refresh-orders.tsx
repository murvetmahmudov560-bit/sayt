'use client';

export default function RefreshOrders({ account, checkout, text }: { account: string; checkout: boolean; text: string }) {
  return <form action={account} method="get" onSubmit={event => {
    event.preventDefault();
    const query = new URLSearchParams({ orders: String(Date.now()) });
    if (checkout) query.set('next', 'checkout');
    window.location.replace(account + '?' + query);
  }}>
    {checkout && <input type="hidden" name="next" value="checkout" />}
    <button className="linkButton" type="submit">{text}</button>
  </form>;
}
