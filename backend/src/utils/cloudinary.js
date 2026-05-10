const cloudinary = require('cloudinary').v2;
const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = require('../config/env');

cloudinary.config({
	cloud_name: CLOUDINARY_CLOUD_NAME,
	api_key: CLOUDINARY_API_KEY,
	api_secret: CLOUDINARY_API_SECRET,
});

/**
 * Upload a base64 or URL image to Cloudinary.
 * @param {string} fileData  - base64 data URI (data:image/...) or remote URL
 * @param {string} folder    - Cloudinary folder name (e.g. 'avatars', 'progress-photos')
 * @param {string} publicId  - optional public_id override
 * @returns {Promise<{url: string, publicId: string}>}
 */
const uploadImage = async (fileData, folder = 'aethra', publicId = undefined) => {
	const options = {
		folder,
		resource_type: 'image',
		quality: 'auto',
		fetch_format: 'auto',
	};

	if (publicId) {
		options.public_id = publicId;
		options.overwrite = true;
	}

	const result = await cloudinary.uploader.upload(fileData, options);

	return {
		url: result.secure_url,
		publicId: result.public_id,
	};
};

/**
 * Delete an image from Cloudinary by its public_id.
 * @param {string} publicId
 */
const deleteImage = async (publicId) => {
	if (!publicId) return;
	await cloudinary.uploader.destroy(publicId);
};

module.exports = { uploadImage, deleteImage };
