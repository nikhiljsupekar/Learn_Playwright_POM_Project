import { test, expect } from "../fixtures/base";

test('Test add employee flow', async ({ loggedIn, addEmployee }) => {

    await addEmployee.addemployee();

    await expect(addEmployee.getToastMsg).toBeVisible();
});
