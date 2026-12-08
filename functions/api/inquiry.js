import { handleInquiryPost } from '../../src/inquiry-handler.js';

export async function onRequestPost(context) {
  return handleInquiryPost(context.request, context.env);
}
