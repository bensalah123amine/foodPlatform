import { MenuItem } from '../entities/MenuItem';
import { MenuCategory } from '../entities/MenuCategory';

export interface IMenuRepository {
  // Menu Categories
  findCategoryById(id: number): Promise<MenuCategory | null>;
  findCategoriesByRestaurant(restaurantId: number): Promise<MenuCategory[]>;
  saveCategory(category: MenuCategory): Promise<MenuCategory>;
  updateCategory(category: MenuCategory): Promise<MenuCategory>;
  deleteCategory(id: number): Promise<void>;

  // Menu Items
  findItemById(id: number): Promise<MenuItem | null>;
  findItemsByRestaurant(restaurantId: number, options: {
    page?: number;
    limit?: number;
    category_id?: number;
    status?: string;
  }): Promise<{ items: MenuItem[]; meta: any }>;
  findItemsByCategory(categoryId: number): Promise<MenuItem[]>;
  findPopularItems(restaurantId?: number, limit?: number): Promise<MenuItem[]>;
  saveItem(item: MenuItem): Promise<MenuItem>;
  updateItem(item: MenuItem): Promise<MenuItem>;
  deleteItem(id: number): Promise<void>;
  existsItem(id: number): Promise<boolean>;
}
