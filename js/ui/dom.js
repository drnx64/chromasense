export function createElement(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

export function createButton(label, onClick, className = 'button') {
  const button = createElement('button', label, className);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

export const reveal = (element, order) => {
  element.style.setProperty('--order', order);
  return element;
};
