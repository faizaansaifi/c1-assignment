/**
 * Expose MongoDB _id as string `id` in JSON (see data-model.md).
 */
function applyIdTransform(schema) {
  schema.set('toJSON', {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret._id.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  });
}

module.exports = { applyIdTransform };
