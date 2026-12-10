import { DomainExceptions } from '../../../../core/exceptions/domain-exceptions.js';

export function validatePagination(page: number, pageSize: number): void {
  if (page < 1) {
    DomainExceptions.validation([
      { field: 'page', message: 'page must be at least 1' },
    ]);
  }
  if (pageSize < 1) {
    DomainExceptions.validation([
      { field: 'pageSize', message: 'pageSize must be at least 1' },
    ]);
  }
}
