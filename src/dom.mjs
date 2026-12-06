export function el(tag, attrs = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value == null) continue;
    if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
    else if (name === 'value') element.value = value;
    else element.setAttribute(name, value);
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    element.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return element;
}
export const text = (value, cls) => el('p', {class: cls}, value);
export const button = (label, action, cls) => el('button', {type: 'button', onclick: action, class: cls}, label);
export const nav = (label, route, cls) => el('a', {href: '#/' + route, class: cls}, label);
export const outbound = (label, url) => el('a', {href: url, target: '_blank', rel: 'noopener noreferrer'}, label);
export const field = (label, name, value = '', options = {}) => {
  const {multiline, ...attrs} = options;
  return el('label', {}, el('span', {}, label), el(multiline ? 'textarea' : 'input', {name, value, ...attrs}));
};
export const card = (...children) => el('section', {class: 'card'}, children);
export function form(label, action, ...children) {
  return el('form', {onsubmit: event => {
    event.preventDefault();
    action(Object.fromEntries(new FormData(event.currentTarget)), event.currentTarget);
  }}, children, el('button', {type: 'submit', class: 'primary'}, label));
}
export const normal = value => value.normalize('NFD').replace(/\p{M}/gu, '').trim().toLocaleLowerCase('pt-BR');
export const dateLabel = date => date.split('-').reverse().join('/');
