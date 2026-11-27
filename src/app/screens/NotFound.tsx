import { Link } from 'react-router-dom';
export function NotFound() {
  return <div><h1>Sayfa bulunamadı</h1><p><Link to="/">Ana sayfaya dön</Link></p></div>;
}
