const CATEGORY_IMAGES = {
  concerts:
    'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80',
  concert:
    'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=900&q=80',
  conference:
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80',
  sports:
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80',
  theatre:
    'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=900&q=80',
  default:
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80',
};

export function getEventImage(event) {
  if (event?.image_url && String(event.image_url).trim() !== '') {
    return String(event.image_url).trim();
  }
  const key = event?.category ? String(event.category).trim().toLowerCase() : 'default';
  return CATEGORY_IMAGES[key] || CATEGORY_IMAGES.default;
}
