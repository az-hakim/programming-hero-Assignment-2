import { RequestHandler } from 'express';
import { sendSuccess } from '../../utils/sendResponse';
import * as authService from './auth.service';
import { LoginInput, SignupInput } from './auth.validation';


export const signup: RequestHandler = async (req, res) => {
  const user = await authService.signup(req.body as SignupInput);
  sendSuccess(res, 201, 'User registered successfully', user);
};

export const login: RequestHandler = async (req, res) => {
  const result = await authService.login(req.body as LoginInput);
  sendSuccess(res, 200, 'Login successful', result);
};
