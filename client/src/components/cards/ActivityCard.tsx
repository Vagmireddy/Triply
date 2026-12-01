import {
  GripVertical, Clock, Utensils, Landmark, Building2,
  ShoppingBag, Sparkles, Edit2, Trash2, ChevronUp, ChevronDown,
} from 'lucide-react';
import { ItineraryActivity } from '../../types';
import { useCurrency } from '../../hooks/useCurrency';
import { cn } from '../../utils';

interface ActivityCardProps {
  activity: ItineraryActivity;
  currency?: string;
  onEdit: (activity: ItineraryActivity) => void;
  onDelete: (id: string) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
}

const typeMeta: Record<string, { icon: typeof Sparkles; badge: string }> = {
  FOOD: { icon: Utensils, badge: 'bg-amber-50 text-amber-700' },
  ATTRACTION: { icon: Landmark, badge: 'bg-blue-50 text-blue-primary' },
  ACCOMMODATION: { icon: Building2, badge: 'bg-purple-50 text-purple-700' },
  SHOPPING: { icon: ShoppingBag, badge: 'bg-pink-50 text-pink-700' },
  ACTIVITY: { icon: Sparkles, badge: 'bg-emerald-50 text-emerald-700' },
};

export default function ActivityCard({
  activity,
  currency = 'USD',
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: ActivityCardProps) {
  const { format } = useCurrency();
  const meta = typeMeta[activity.activityType?.toUpperCase()] || typeMeta.ACTIVITY;
  const Icon = meta.icon;

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all group">
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-0.5 pt-1 text-gray-300 group-hover:text-text-secondary cursor-grab active:cursor-grabbing">
          <GripVertical className="w-4 h-4" />
        </div>

        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0', meta.badge)}>
          <Icon className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-heading font-semibold text-sm text-navy">{activity.title}</h4>
              {(activity.startTime || activity.endTime) && (
                <p className="text-xs font-body text-text-secondary flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 text-blue-primary" />
                  {activity.startTime || '--:--'} {activity.endTime ? `– ${activity.endTime}` : ''}
                </p>
              )}
            </div>

            {typeof activity.estimatedCost === 'number' && activity.estimatedCost > 0 && (
              <span className="text-xs font-heading font-bold text-navy bg-offwhite px-2.5 py-1 rounded-full border border-gray-100">
                {format(activity.estimatedCost, currency)}
              </span>
            )}
          </div>

          {activity.description && (
            <p className="text-xs font-body text-text-secondary mt-2 line-clamp-2">{activity.description}</p>
          )}
          {activity.notes && (
            <p className="text-xs font-body text-blue-primary/80 bg-blue-50/60 px-2.5 py-1 rounded-lg mt-2">
              Note: {activity.notes}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {onMoveUp && (
            <button
              type="button"
              disabled={isFirst}
              onClick={onMoveUp}
              title="Move up"
              className="p-1.5 rounded-lg text-text-secondary hover:bg-gray-100 disabled:opacity-30"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          )}
          {onMoveDown && (
            <button
              type="button"
              disabled={isLast}
              onClick={onMoveDown}
              title="Move down"
              className="p-1.5 rounded-lg text-text-secondary hover:bg-gray-100 disabled:opacity-30"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(activity)}
            title="Edit activity"
            className="p-1.5 rounded-lg text-text-secondary hover:bg-sky hover:text-navy transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(activity.id)}
            title="Delete activity"
            className="p-1.5 rounded-lg text-text-secondary hover:bg-red-50 hover:text-red-500 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
