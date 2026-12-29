import { icon } from './icons.js';

export function createElement(tag, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

export function createIcon(name, size = 20) {
  const wrapper = createElement('span');
  wrapper.innerHTML = icon(name, size);
  return wrapper.firstElementChild;
}

export function createButton(label, onClick, className = 'button', iconName = '') {
  const button = createElement('button', '', className);
  button.type = 'button';
  if (iconName) {
    button.append(createIcon(iconName));
    button.append(createElement('span', label));
  } else {
    button.textContent = label;
  }
  button.addEventListener('click', onClick);
  return button;
}

export const reveal = (element, order) => {
  element.style.setProperty('--order', order);
  return element;
};
