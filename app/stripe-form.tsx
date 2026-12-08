'use client';

import { CheckoutFormProvider, CheckoutForm, useCheckoutForm } from '@stripe/react-stripe-js/checkout';
import { loadStripe } from '@stripe/stripe-js';
import { useMemo, useState } from 'react';

function PaymentForm({ errorText }: { errorText: string }) {
  const form = useCheckoutForm();
  const [failed, setFailed] = useState(false);
  if (form.type === 'error') return <p role="alert">{errorText}</p>;

  return <>
    {failed && <p role="alert">{errorText}</p>}
    <CheckoutForm onConfirm={async event => {
      if (form.type !== 'success') return;
      setFailed(false);
      try {
        await form.checkout.confirm({ formConfirmEvent: event });
      } catch {
        setFailed(true);
      }
    }} />
  </>;
}

export default function StripeTestForm({ publishableKey, clientSecret, errorText, defaultEmail }: {
  publishableKey: string; clientSecret: string; errorText: string; defaultEmail: string;
}) {
  const stripe = useMemo(() => loadStripe(publishableKey), [publishableKey]);
  return <CheckoutFormProvider stripe={stripe} options={{ clientSecret, defaultValues: { email: defaultEmail } }}>
    <PaymentForm errorText={errorText} />
  </CheckoutFormProvider>;
}
