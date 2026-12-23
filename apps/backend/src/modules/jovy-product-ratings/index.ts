import { Module } from "@medusajs/framework/utils"
import JovyProductRatingsModuleService from "./service"

export const JOVY_PRODUCT_RATINGS_MODULE = "jovy_product_ratings"

export default Module(JOVY_PRODUCT_RATINGS_MODULE, {
  service: JovyProductRatingsModuleService,
})
