import { lazy, Suspense } from 'react';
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
import Blog from './pages/Blog.jsx';
import NotFound from './pages/NotFound.jsx';

// Markdown rendering is only needed on a post page, so it is split out of the main bundle.
const BlogPost = lazy(() => import('./pages/BlogPost.jsx'));

// The writing desk (editor and all) is loaded only when someone opens /admin, so visitors never download it.
const AdminShell = lazy(() => import('./pages/admin/AdminShell.jsx'));
const Login = lazy(() => import('./pages/admin/Login.jsx'));
const Posts = lazy(() => import('./pages/admin/Posts.jsx'));
const Editor = lazy(() => import('./pages/admin/Editor.jsx'));
const Settings = lazy(() => import('./pages/admin/Settings.jsx'));
const MediaAdmin = lazy(() => import('./pages/admin/MediaAdmin.jsx'));
const FeaturedAdmin = lazy(() => import('./pages/admin/FeaturedAdmin.jsx'));

export default function App() {
  return (
    <Suspense fallback={<p className="notice" style={{ padding: '2rem' }}>Loading…</p>}>
      <Routes>
        <Route path="admin/login" element={<Login />} />
        <Route path="admin" element={<AdminShell />}>
          <Route index element={<Posts />} />
          <Route path="posts/:id" element={<Editor />} />
          <Route path="media" element={<MediaAdmin />} />
          <Route path="featured" element={<FeaturedAdmin />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="under-the-tree" element={<UnderTheTree />} />
          <Route path="books" element={<Books />} />
          <Route path="blog" element={<Blog />} />
          <Route path="blog/:slug" element={<BlogPost />} />
          <Route path="media" element={<Media />} />
          <Route path="impact" element={<Impact />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="contact" element={<Contact />} />
          <Route path="sources" element={<Sources />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
