// The published version has a physical page at every URL. The portable
// single-file build loads the same screens using its own query string.
const offline = location.protocol === 'file:'
const parts = location.pathname.replace(/\/index\.html$/,'/').split('/').filter(Boolean)
const query = new URLSearchParams(location.search)
export const isProjects = offline ? query.has('projects') : parts[0]==='projects'
export const academicPage = (['research','awards'] as const).find(key=>offline?query.has(key):parts[0]===key)
export const isHome = !isProjects && !academicPage
export const academicHref = (key:'research'|'awards',anchor='') =>
  (offline?'?'+key:'/'+key+'/')+(anchor?'#'+anchor:'')
export const currentSlug = isProjects ? (offline ? query.get('projects') : parts[1]) || '' : ''
export const projectHref = (slug='') => offline
  ? '?projects='+encodeURIComponent(slug)
  : '/projects/'+(slug ? slug+'/' : '')
export const homeHref = (hash='home') => (!isHome ? (offline ? location.pathname.split('/').pop() : '/') : '')+'#'+hash

