import type { Service, ServiceInput } from '@/types/api';

import { CrudRepository } from './crud-repository';

export type ServiceQuery = {
  q?: string;
  active?: boolean;
  category?: string;
  _sort?: 'name' | 'category' | 'updatedAt';
  _order?: 'asc' | 'desc';
};

/** The price list (`/services`). */
export class ServiceRepository extends CrudRepository<Service, ServiceInput, ServiceQuery> {
  protected override readonly path: string = '/services';

  public setActive(id: string, active: boolean): Promise<Service> {
    return this.update(id, { active });
  }
}
