import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import UnderTheTree from './pages/UnderTheTree.jsx';
import Books from './pages/Books.jsx';
import Media from './pages/Media.jsx';
import Impact from './pages/Impact.jsx';
import Gallery from './pages/Gallery.jsx';
import Contact from './pages/Contact.jsx';
import Sources from './pages/Sources.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="under-the-tree" element={<UnderTheTree />} />
        <Route path="books" element={<Books />} />
        <Route path="media" element={<Media />} />
        <Route path="impact" element={<Impact />} />
        <Route path="gallery" element={<Gallery />} />
        <Route path="contact" element={<Contact />} />
        <Route path="sources" element={<Sources />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
