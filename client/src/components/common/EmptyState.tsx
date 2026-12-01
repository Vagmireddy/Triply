import React from 'react';
import Button from './Button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 bg-white rounded-2xl border border-gray-100 shadow-card">
      <div className="w-16 h-16 rounded-2xl bg-sky/60 flex items-center justify-center text-blue-primary mb-5">
        {icon}
      </div>
      <h3 className="font-heading font-bold text-xl text-navy mb-2">{title}</h3>
      <p className="font-body text-sm text-text-secondary max-w-md mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction}>{actionLabel}</Button>
      )}
    </div>
  );
}
