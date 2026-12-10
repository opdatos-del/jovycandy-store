import { compensateProductFamilyLink } from "@jovy/workflows/jovy-catalogue/product-family"

function containerWith(link: { create: jest.Mock; dismiss: jest.Mock }) {
  return { resolve: () => link }
}

describe("Product Family Link compensation", () => {
  it("dismisses the new family and restores the previous one", async () => {
    const link = { create: jest.fn(), dismiss: jest.fn() }
    await compensateProductFamilyLink(
      { product_id: "prod_1", previous_family_id: "fam_previous", next_family_id: "fam_next" },
      containerWith(link),
    )

    expect(link.dismiss).toHaveBeenCalledTimes(1)
    expect(link.dismiss).toHaveBeenCalledWith({
      jovy_catalogue: { jovy_product_family_id: "fam_next" },
      product: { product_id: "prod_1" },
    })
    expect(link.create).toHaveBeenCalledTimes(1)
    expect(link.create).toHaveBeenCalledWith({
      jovy_catalogue: { jovy_product_family_id: "fam_previous" },
      product: { product_id: "prod_1" },
    })
    expect(link.dismiss.mock.invocationCallOrder[0]).toBeLessThan(link.create.mock.invocationCallOrder[0])
  })

  it("only restores the previous family when the failed change was a removal", async () => {
    const link = { create: jest.fn(), dismiss: jest.fn() }
    await compensateProductFamilyLink(
      { product_id: "prod_1", previous_family_id: "fam_previous", next_family_id: null },
      containerWith(link),
    )

    expect(link.dismiss).not.toHaveBeenCalled()
    expect(link.create).toHaveBeenCalledWith({
      jovy_catalogue: { jovy_product_family_id: "fam_previous" },
      product: { product_id: "prod_1" },
    })
  })

  it("only dismisses the new family when there was no previous link", async () => {
    const link = { create: jest.fn(), dismiss: jest.fn() }
    await compensateProductFamilyLink(
      { product_id: "prod_1", previous_family_id: null, next_family_id: "fam_next" },
      containerWith(link),
    )

    expect(link.dismiss).toHaveBeenCalledTimes(1)
    expect(link.create).not.toHaveBeenCalled()
  })

  it("is a no-op when neither a new nor a previous family exists", async () => {
    const link = { create: jest.fn(), dismiss: jest.fn() }
    await compensateProductFamilyLink(
      { product_id: "prod_1", previous_family_id: null, next_family_id: null },
      containerWith(link),
    )

    expect(link.create).not.toHaveBeenCalled()
    expect(link.dismiss).not.toHaveBeenCalled()
  })
})
