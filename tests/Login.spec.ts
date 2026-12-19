import {test, expect} from '@playwright/test'
import { LoginPage } from '../pages/LoginPage'


test('user login test', async ({ page }) =>

{
  const loginPage= new LoginPage(page); // object creation for loginpage

  await loginPage.visit(); // called the method from loginPage
  
  await loginPage.loginUser();//called the method from loginPage
  
  await expect(loginPage.dashboardText).toHaveText("Dashboard") //called the method from loginPage

});

