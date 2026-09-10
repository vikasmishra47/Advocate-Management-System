import { motion } from 'framer-motion';
import { LAYOUT_TRANSITION } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function ListItem({
  leading,
  title,
  meta,
  fields,
  trailing,
  actions,
  onClick,
  className = '',
  children,
  titleLayoutId,
  selected,
}) {
  const reduce = usePrefersReducedMotion();
  const Tag = onClick ? 'button' : 'article';
  const metaList = Array.isArray(meta) ? meta.filter(Boolean) : meta ? [meta] : [];
  const TitleTag = titleLayoutId ? motion.div : 'div';
  const fieldList = (fields || []).filter((f) => f && (f.value || f.value === 0));

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={`list-item${onClick ? ' clickable' : ''}${selected ? ' is-selected' : ''}${
        fieldList.length ? ' has-fields' : ''
      }${actions ? ' has-actions' : ''}${className ? ` ${className}` : ''}`}
      onClick={onClick}
    >
      <div className="list-item-main">
        {leading ? <span className="list-item-leading">{leading}</span> : null}
        <div className="list-item-copy">
          {title ? (
            <TitleTag
              className="list-item-title"
              layoutId={titleLayoutId}
              transition={reduce ? { duration: 0 } : LAYOUT_TRANSITION}
            >
              {title}
            </TitleTag>
          ) : null}
          {metaList.map((line, i) => (
            <div key={i} className="list-item-meta">
              {line}
            </div>
          ))}
          {children}
        </div>
      </div>
      {trailing ? <div className="list-item-trailing">{trailing}</div> : null}
      {fieldList.length ? (
        <dl className="list-item-fields">
          {fieldList.map((field) => (
            <div key={field.label} className="list-item-field">
              <dt>{field.label}</dt>
              <dd>{field.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {actions ? <div className="list-item-actions">{actions}</div> : null}
    </Tag>
  );
}
