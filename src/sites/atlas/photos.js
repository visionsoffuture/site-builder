const files = import.meta.glob('./photos/*.{jpg,jpeg,webp,png,avif}', {
  eager: true, query: '?url', import: 'default',
});
const photos = new Map(Object.entries(files).map(([path, url]) => [
  path.split('/').pop().split('.')[0], url,
]));

function displayPhoto(selector, url) {
  const frame = document.querySelector(selector);
  if (!frame || !url) return;
  const image = new Image();
  image.onload = () => {
    frame.style.setProperty('--photo', `url("${url}")`);
    frame.classList.add('has-photo');
  };
  image.src = url;
}

const mobile = document.body.classList.contains('is-phone');
displayPhoto('.scape', (mobile && photos.get('hero-phone')) || photos.get('hero') || photos.get('svaneti'));
for (const place of ['svaneti', 'kumano', 'azores', 'lofoten']) {
  displayPhoto('.art-' + place, photos.get(place) || (place === 'svaneti' && photos.get('hero')));
}
