export default function AddressDetails({ address }) {
  return <div className="ae-address-details"><strong>{address.recipient_name}</strong><p>{address.address_line1}{address.address_line2 && <>, {address.address_line2}</>}</p>
    <p>{[address.city, address.region, address.postal_code].filter(Boolean).join(', ')}</p><p>{address.country_code === 'SA' ? 'Saudi Arabia' : address.country_code}</p><p>{address.phone}</p></div>;
}
