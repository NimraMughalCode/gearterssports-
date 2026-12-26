import { configureStore } from "@reduxjs/toolkit";
import testReducer from "./TestSlice";
import CategoriesReducer from "./CategoriesSlice";
import productsReducer from "./ProductsSlice";
import cartReducer from "./CartSlice";

const store = configureStore({
  reducer: {
    test: testReducer,
    categories: CategoriesReducer,
    products: productsReducer,
    cart: cartReducer,
  },
});

export default store;
