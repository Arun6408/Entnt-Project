import React from 'react';
import { clsx } from 'clsx';

const Card = ({ children, className = '', ...props }) => (
  <div
    className={clsx(
      'bg-white overflow-hidden shadow rounded-lg',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export const CardHeader = ({ children, className = '', ...props }) => (
  <div
    className={clsx('px-4 py-5 sm:px-6 border-b border-gray-200', className)}
    {...props}
  >
    {children}
  </div>
);

export const CardBody = ({ children, className = '', ...props }) => (
  <div
    className={clsx('px-4 py-5 sm:p-6', className)}
    {...props}
  >
    {children}
  </div>
);

export const CardFooter = ({ children, className = '', ...props }) => (
  <div
    className={clsx('px-4 py-4 sm:px-6 border-t border-gray-200', className)}
    {...props}
  >
    {children}
  </div>
);

export default Card;
