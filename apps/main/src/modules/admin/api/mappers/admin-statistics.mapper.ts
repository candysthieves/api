import type {
  AdminStatisticsPointViewType,
  AdminStatisticsViewType,
} from '../view-types/admin-statistics-view.type.js';

export class AdminStatisticsMapper {
  static toView(
    current: AdminStatisticsPointViewType[],
    previous: AdminStatisticsPointViewType[],
  ): AdminStatisticsViewType {
    return {
      current: current.map(this.boostPoint),
      previous: previous.map(this.boostPoint),
    };
  }

  // Temporary +50% boost for testing charts
  private static boostPoint(
    item: AdminStatisticsPointViewType,
  ): AdminStatisticsPointViewType {
    return { ...item, count: Math.round(item.count * 1.5) };
  }
}
