export type Locale = 'en' | 'de';
export type Market = 'US' | 'EU';
export type DeliveryOption = { market: Market; country: string; feeCents: number };
export const storeContentPages = ['about', 'contact', 'shipping', 'returns'] as const;
export type StoreContentPage = (typeof storeContentPages)[number];

export function isStoreContentPage(value: unknown): value is StoreContentPage {
  return storeContentPages.some(page => page === value);
}
type Localized = Record<Locale, string>;
type Fit = { model: string; first: number; last: number };
export type Category = { id: string; name: Localized };

export type Product = {
  id: string;
  brand: 'BMW' | 'Mercedes-Benz';
  category: string;
  image: string;
  stock: number;
  fit: Fit[];
  name: Localized;
  description: Localized;
  price: Record<Market, number>;
};

export const brands = ['BMW', 'Mercedes-Benz'] as const;

export const copy = {
  en: {
    meta: 'Premium automotive accessories', skip: 'Skip to content', region: 'Market', language: 'Language', menu: 'Menu',
    home: 'Home', shop: 'Shop', about: 'About', contact: 'Contact', cart: 'Cart', checkout: 'Checkout',
    heroTop: 'Upgrade', heroBottom: 'your drive.', heroBody: 'Premium interior and exterior upgrades for BMW and Mercedes-Benz.',
    shopAll: 'Shop all accessories', choose: 'Find your fit', chooseBody: 'Select your vehicle to see compatible accessories.',
    brand: 'Make', model: 'Model', year: 'Year', category: 'Category', all: 'All', find: 'Find accessories', reset: 'Clear filters',
    collections: 'Shop by make', featured: 'Featured accessories', exterior: 'Exterior', interior: 'Interior', collection: 'Explore collection',
    carouselPrevious: 'Previous products', carouselNext: 'Next products', carouselPause: 'Pause', carouselPlay: 'Play',
    result: 'Product', results: 'Products', noResults: 'No products match these filters.', back: 'Back to shop', fit: 'Vehicle compatibility',
    searchProducts: 'Search products', searchHint: 'Product, part code or vehicle model',
    inStockOnly: 'In stock only',
    sortBy: 'Sort by', sortOptions: { default: 'Default', 'price-asc': 'Price low to high', 'price-desc': 'Price high to low', name: 'Name A–Z' },
    productCode: 'Part code', browseFit: (model: string) => `Browse accessories for ${model}`,
    add: 'Add to cart', added: 'Added to cart', viewCart: 'View cart', empty: 'Your cart is empty.', remove: 'Remove',
    subtotal: 'Subtotal', total: 'Demo total', qty: 'Quantity', order: 'Place demo order', success: 'Demo order complete',
    account: 'Account', guest: 'Continue as guest', checkoutAccount: 'Use my account', signInCheckout: 'Sign in to use your account',
    unavailable: 'One or more items are no longer available in this quantity.', failed: 'Could not save the demo order. Please try again.',
    unconfirmed: 'We couldn’t confirm your demo order. Try again in this tab.',
    cartChanged: 'Your cart changed in another tab. Review it before placing an order.',
    unavailableCartItems: 'Some items are no longer listed in the shop.', removeUnavailable: 'Remove unlisted items',
    reviewCart: 'Review cart', availableStock: (count: number) => `Only ${count} left in stock`,
    signin: 'Sign in again to save the order to your account.', pending: 'Saving…', outOfStock: 'Out of stock',
    stripeTest: 'Test card payment', stripeNote: 'Use Stripe test card details. No real payment will be collected.',
    shippingFee: 'Demo delivery', shippingChanged: 'Delivery options changed. Review the updated quote before ordering.',
    noDelivery: 'Demo checkout is unavailable for this market at the moment.',
    successBody: 'You completed the sample checkout. No payment was collected.', demo: 'Store preview. Products, compatibility and prices are illustrative.',
    demoPay: 'Demo checkout. Use sample details. No payment will be collected.', email: 'Example email', name: 'Full name',
    address: 'Street address', city: 'City', postal: 'Postal code', country: 'Country', selectCountry: 'Select country',
    shipping: 'Shipping', returns: 'Returns', help: 'Customer care', summary: 'Order summary', copyright: 'Car Monarch',
    aboutBody: 'Car Monarch is a store concept for upgrading BMW and Mercedes-Benz interiors and exteriors. Browse by vehicle to explore accessories for your model.',
    contactBody: 'Customer support contact details will be added before launch.',
    shippingBody: 'This store preview illustrates checkout for the United States and selected European destinations. Delivery times and rates will be published before launch.',
    returnsBody: 'The returns process and policy will be published before launch.',
  },
  de: {
    meta: 'Premium-Autozubehör', skip: 'Zum Inhalt springen', region: 'Markt', language: 'Sprache', menu: 'Menü',
    home: 'Startseite', shop: 'Shop', about: 'Über uns', contact: 'Kontakt', cart: 'Warenkorb', checkout: 'Kasse',
    heroTop: 'Mehr aus', heroBottom: 'deinem Auto.', heroBody: 'Premium-Zubehör für den Innen- und Außenbereich von BMW und Mercedes-Benz.',
    shopAll: 'Alles Zubehör ansehen', choose: 'Zubehör passend zum Auto', chooseBody: 'Wähle dein Fahrzeug und entdecke passendes Zubehör.',
    brand: 'Marke', model: 'Modell', year: 'Baujahr', category: 'Kategorie', all: 'Alle', find: 'Zubehör finden', reset: 'Filter zurücksetzen',
    collections: 'Nach Marke einkaufen', featured: 'Ausgewähltes Zubehör', exterior: 'Exterieur', interior: 'Interieur', collection: 'Kollektion ansehen',
    carouselPrevious: 'Vorherige Produkte', carouselNext: 'Nächste Produkte', carouselPause: 'Pause', carouselPlay: 'Abspielen',
    result: 'Produkt', results: 'Produkte', noResults: 'Keine Produkte entsprechen diesen Filtern.', back: 'Zurück zum Shop', fit: 'Fahrzeugkompatibilität',
    searchProducts: 'Produkte suchen', searchHint: 'Produkt, Artikelcode oder Fahrzeugmodell',
    inStockOnly: 'Nur auf Lager',
    sortBy: 'Sortieren nach', sortOptions: { default: 'Standard', 'price-asc': 'Preis aufsteigend', 'price-desc': 'Preis absteigend', name: 'Name A–Z' },
    productCode: 'Artikelcode', browseFit: (model: string) => `Zubehör für ${model} ansehen`,
    add: 'In den Warenkorb', added: 'Im Warenkorb', viewCart: 'Zum Warenkorb', empty: 'Dein Warenkorb ist leer.', remove: 'Entfernen',
    subtotal: 'Zwischensumme', total: 'Demo-Gesamtsumme', qty: 'Menge', order: 'Demo-Bestellung aufgeben', success: 'Demo-Bestellung abgeschlossen',
    account: 'Konto', guest: 'Als Gast fortfahren', checkoutAccount: 'Mein Konto verwenden', signInCheckout: 'Mit deinem Konto anmelden',
    unavailable: 'Mindestens ein Artikel ist nicht mehr in dieser Menge verfügbar.', failed: 'Die Demo-Bestellung konnte nicht gespeichert werden. Bitte versuche es erneut.',
    unconfirmed: 'Wir konnten deine Demo-Bestellung nicht bestätigen. Versuche es erneut in diesem Tab.',
    cartChanged: 'Dein Warenkorb wurde in einem anderen Tab geändert. Prüfe ihn vor dem Bestellen.',
    unavailableCartItems: 'Einige Artikel werden im Shop nicht mehr angeboten.', removeUnavailable: 'Nicht mehr angebotene Artikel entfernen',
    reviewCart: 'Warenkorb prüfen', availableStock: (count: number) => `Nur noch ${count} auf Lager`,
    signin: 'Melde dich erneut an, um die Bestellung in deinem Konto zu speichern.', pending: 'Wird gespeichert…', outOfStock: 'Ausverkauft',
    stripeTest: 'Kartenzahlung testen', stripeNote: 'Verwende Stripe-Testkartendaten. Es wird keine echte Zahlung eingezogen.',
    shippingFee: 'Demo-Versand', shippingChanged: 'Die Versandoptionen haben sich geändert. Prüfe das aktualisierte Angebot vor der Bestellung.',
    noDelivery: 'Die Demo-Kasse ist für diesen Markt derzeit nicht verfügbar.',
    successBody: 'Du hast den Beispielkauf abgeschlossen. Es wurde keine Zahlung eingezogen.', demo: 'Shop-Vorschau. Produkte, Kompatibilität und Preise sind Beispiele.',
    demoPay: 'Demo-Kasse. Bitte Beispieldaten eingeben. Es wird keine Zahlung eingezogen.', email: 'Beispiel-E-Mail', name: 'Vollständiger Name',
    address: 'Straße und Hausnummer', city: 'Ort', postal: 'Postleitzahl', country: 'Land', selectCountry: 'Land auswählen',
    shipping: 'Versand', returns: 'Rückgabe', help: 'Kundenservice', summary: 'Bestellübersicht', copyright: 'Car Monarch',
    aboutBody: 'Car Monarch ist ein Shop-Konzept für die Aufwertung von BMW und Mercedes-Benz. Entdecke passendes Zubehör für den Innen- und Außenbereich deines Modells.',
    contactBody: 'Die Kontaktdaten für den Kundenservice werden vor dem Start ergänzt.',
    shippingBody: 'Die Shop-Vorschau zeigt den Bestellablauf für die USA und ausgewählte europäische Länder. Lieferzeiten und Versandkosten werden vor dem Start veröffentlicht.',
    returnsBody: 'Informationen zum Ablauf und zu den Bedingungen für Rückgaben werden vor dem Start veröffentlicht.',
  }
};
