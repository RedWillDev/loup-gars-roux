import { createRoot } from 'react-dom/client';
import Werewolf from '../app/loup-garou/page';
import '../app/globals.css';
import '../app/village.css';
import '../app/home.css';
import '../app/narrateur-nuit.css';
createRoot(document.getElementById('root')!).render(<Werewolf />);
