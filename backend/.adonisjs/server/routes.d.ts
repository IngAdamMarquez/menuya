import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'public_menus.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'auth.register': { paramsTuple?: []; params?: {} }
    'auth.login': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'restaurant.show': { paramsTuple?: []; params?: {} }
    'restaurant.update': { paramsTuple?: []; params?: {} }
    'restaurant.publish': { paramsTuple?: []; params?: {} }
    'restaurant.unpublish': { paramsTuple?: []; params?: {} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'categories.store': { paramsTuple?: []; params?: {} }
    'categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dishes.index': { paramsTuple?: []; params?: {} }
    'dishes.store': { paramsTuple?: []; params?: {} }
    'dishes.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dishes.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'menu_imports.store': { paramsTuple?: []; params?: {} }
    'menu_imports.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'menu_imports.confirm': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'menu_imports.discard': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  GET: {
    'public_menus.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'restaurant.show': { paramsTuple?: []; params?: {} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'dishes.index': { paramsTuple?: []; params?: {} }
    'menu_imports.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  HEAD: {
    'public_menus.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'restaurant.show': { paramsTuple?: []; params?: {} }
    'categories.index': { paramsTuple?: []; params?: {} }
    'dishes.index': { paramsTuple?: []; params?: {} }
    'menu_imports.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  POST: {
    'auth.register': { paramsTuple?: []; params?: {} }
    'auth.login': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'restaurant.publish': { paramsTuple?: []; params?: {} }
    'restaurant.unpublish': { paramsTuple?: []; params?: {} }
    'categories.store': { paramsTuple?: []; params?: {} }
    'dishes.store': { paramsTuple?: []; params?: {} }
    'menu_imports.store': { paramsTuple?: []; params?: {} }
    'menu_imports.confirm': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'menu_imports.discard': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PATCH: {
    'restaurant.update': { paramsTuple?: []; params?: {} }
    'categories.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dishes.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'categories.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dishes.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}